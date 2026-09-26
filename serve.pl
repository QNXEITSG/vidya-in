#!/usr/bin/perl
# Minimal static file server for local preview (perl, no dependencies).
use strict;
use warnings;
use IO::Socket::INET;

my $ROOT = $ARGV[0] || '.';
my $PORT = $ARGV[1] || 8471;

my %MIME = (
    html => 'text/html; charset=utf-8',
    css  => 'text/css; charset=utf-8',
    js   => 'application/javascript; charset=utf-8',
    json => 'application/json; charset=utf-8',
    svg  => 'image/svg+xml',
    png  => 'image/png',
    jpg  => 'image/jpeg',
    jpeg => 'image/jpeg',
    gif  => 'image/gif',
    ico  => 'image/x-icon',
    woff => 'font/woff',
    woff2=> 'font/woff2',
    txt  => 'text/plain; charset=utf-8',
);

my $srv = IO::Socket::INET->new(
    LocalAddr => '127.0.0.1',
    LocalPort => $PORT,
    Listen    => 20,
    Reuse     => 1,
) or die "Cannot bind 127.0.0.1:$PORT: $!";

print "Serving $ROOT at http://127.0.0.1:$PORT\n";
$| = 1;

while (my $c = $srv->accept) {
    my $req = <$c>;
    next unless defined $req && $req =~ m{^GET\s+(\S+)\s+HTTP};
    my $path = $1;
    $path =~ s/\?.*$//;           # drop query string
    $path =~ s/#[^#]*$//;         # drop fragment

    # normalize and block path traversal
    my @parts;
    for my $seg (split m{/}, $path) {
        next if $seg eq '' || $seg eq '.';
        if ($seg eq '..') { pop @parts; next; }
        push @parts, $seg;
    }
    my $rel = join('/', @parts);
    $rel = 'index.html' if $rel eq '';
    my $file = "$ROOT/$rel";

    if (-f $file) {
        open my $fh, '<:raw', $file or do { print $c "HTTP/1.0 500 Internal Error\r\n\r\n"; close $c; next; };
        local $/; my $body = <$fh>; close $fh;
        my ($ext) = $file =~ /\.([A-Za-z0-9]+)$/;
        my $mime = $MIME{lc($ext // '')} // 'application/octet-stream';
        print $c "HTTP/1.0 200 OK\r\nContent-Type: $mime\r\nContent-Length: "
                 . length($body) . "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
        print $c $body;
        print "200 $rel\n";
    } else {
        my $body = "<h1>404 Not Found</h1>$rel";
        print $c "HTTP/1.0 404 Not Found\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: "
                 . length($body) . "\r\nConnection: close\r\n\r\n$body";
        print "404 $rel\n";
    }
    close $c;
}
